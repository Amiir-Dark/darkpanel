import {
	ArrowPathIcon,
	ArrowRightIcon,
	CheckIcon,
	ClipboardDocumentIcon,
} from "@heroicons/react/24/outline";
import {
	Badge,
	Box,
	Button,
	Flex,
	FormControl,
	FormErrorMessage,
	FormHelperText,
	FormLabel,
	HStack,
	IconButton,
	Input,
	InputGroup,
	InputRightElement,
	Modal,
	ModalCloseButton,
	ModalOverlay,
	SimpleGrid,
	Text,
	Tooltip,
	VStack,
	useColorModeValue,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { copyTextToClipboard } from "utils/clipboard";
import { SearchableTagSelect } from "./common/SearchableTagSelect";
import { OutboundTestButton } from "./xray/OutboundTestButton";
import {
	XrayDialogSection,
	XrayFieldGrid,
	XrayModalBody,
	XrayModalContent,
	XrayModalFooter,
	XrayModalHeader,
} from "./xray/XrayDialog";

const uuidPattern =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const generateUuid = () => {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
		return crypto.randomUUID();
	}
	return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
		const r = (Math.random() * 16) | 0;
		const v = ch === "x" ? r : (r & 0x3) | 0x8;
		return v.toString(16);
	});
};

const defaultValues = (reverseCount) => ({
	type: "internal",
	protocolMode: "vless",
	tag: `reverse-${reverseCount + 1}`,
	domain: "reverse.xui",
	credentialId: generateUuid(),
	flow: "",
	interconnectionOutboundTag: "",
	outboundTag: "",
	interconnectionInboundTag: "",
	inboundTags: [],
});

const FlowNode = ({ label, highlight = false, muted = false }) => {
	const bg = useColorModeValue(
		highlight ? "primary.50" : muted ? "gray.100" : "white",
		highlight ? "rgba(99, 102, 241, 0.18)" : muted ? "whiteAlpha.50" : "whiteAlpha.100",
	);
	const border = useColorModeValue(
		highlight ? "primary.400" : "gray.200",
		highlight ? "primary.400" : "whiteAlpha.200",
	);
	const color = useColorModeValue(
		highlight ? "primary.700" : muted ? "gray.500" : "gray.800",
		highlight ? "primary.200" : muted ? "gray.400" : "gray.100",
	);
	return (
		<Box
			px={2.5}
			py={1}
			borderRadius="md"
			borderWidth="1px"
			borderColor={border}
			bg={bg}
			color={color}
			fontSize="xs"
			fontFamily={highlight ? "mono" : "inherit"}
			fontWeight={highlight ? "semibold" : "medium"}
			whiteSpace="nowrap"
			maxW="180px"
			overflow="hidden"
			textOverflow="ellipsis"
		>
			{label}
		</Box>
	);
};

export const ReverseModal = ({
	isOpen,
	onClose,
	mode,
	initialReverse,
	inboundTags,
	outboundTags,
	outboundOptions,
	vlessInboundTags,
	vlessOutboundTags,
	vlessOutboundOptions,
	vlessOutboundDetails,
	existingTags,
	reverseCount,
	onTestOutbound,
	outboundTestingByTag = {},
	onSubmit,
}) => {
	const { t } = useTranslation();
	const [copiedUuid, setCopiedUuid] = useState(false);

	const cardBg = useColorModeValue("gray.50", "whiteAlpha.50");
	const cardActiveBg = useColorModeValue("primary.50", "rgba(99, 102, 241, 0.14)");
	const cardBorder = useColorModeValue("gray.200", "whiteAlpha.200");
	const cardActiveBorder = useColorModeValue("primary.500", "primary.400");
	const flowBg = useColorModeValue("gray.50", "blackAlpha.300");
	const mutedText = useColorModeValue("gray.600", "gray.400");
	const arrowColor = useColorModeValue("gray.400", "gray.500");

	const form = useForm({
		defaultValues: defaultValues(reverseCount),
	});

	useEffect(() => {
		if (!isOpen) return;
		setCopiedUuid(false);
		form.reset(
			initialReverse
				? { ...defaultValues(reverseCount), ...initialReverse }
				: defaultValues(reverseCount),
		);
	}, [form, initialReverse, isOpen, reverseCount]);

	const type = form.watch("type");
	const protocolMode = form.watch("protocolMode") || "vless";
	const isDomainMode = protocolMode === "domain";
	const tag = form.watch("tag");
	const domain = form.watch("domain") || "";
	const credentialId = form.watch("credentialId");
	const connectionOutbound = form.watch("interconnectionOutboundTag");
	const connectionDetails = vlessOutboundDetails?.[connectionOutbound];
	const targetOutbound = form.watch("outboundTag");
	const connectionInbound = form.watch("interconnectionInboundTag");
	const sourceInbounds = form.watch("inboundTags") ?? [];
	const flowValue = form.watch("flow");

	const duplicateTag = existingTags.includes(tag.trim());
	const tagInvalid = !tag.trim() || duplicateTag;
	const domainInvalid = isDomainMode && !domain.trim();
	const credentialInvalid =
		!isDomainMode && type === "public" && !uuidPattern.test(credentialId.trim());
	const isValid =
		!tagInvalid &&
		!domainInvalid &&
		!credentialInvalid &&
		(type === "internal"
			? Boolean(connectionOutbound && targetOutbound)
			: Boolean(connectionInbound && sourceInbounds.length));

	const activeUuid =
		type === "internal" ? connectionDetails?.credentialId || "" : credentialId;

	const handleCopyUuid = async (value) => {
		if (!value) return;
		await copyTextToClipboard(value);
		setCopiedUuid(true);
		setTimeout(() => setCopiedUuid(false), 1800);
	};

	const handleRegenerateUuid = () => {
		form.setValue("credentialId", generateUuid(), { shouldDirty: true });
		setCopiedUuid(false);
	};

	const submit = form.handleSubmit((values) => {
		if (!isValid) return;
		onSubmit({
			...values,
			protocolMode: values.protocolMode || "vless",
			tag: values.tag.trim(),
			domain: (values.domain || "").trim(),
			credentialId: values.credentialId.trim(),
			flow: values.flow.trim(),
			inboundTags: values.inboundTags ?? [],
		});
	});

	const safeTag = tag.trim() || "reverse-1";
	const sourceSummary = sourceInbounds.length
		? sourceInbounds.length === 1
			? sourceInbounds[0]
			: `${sourceInbounds[0]} +${sourceInbounds.length - 1}`
		: t("pages.xray.reverse.selectSourceInbounds");

	return (
		<Modal isOpen={isOpen} onClose={onClose} size="2xl" scrollBehavior="inside">
			<ModalOverlay bg="blackAlpha.400" />
			<XrayModalContent mx="3">
				<XrayModalHeader>
					{mode === "edit"
						? t("pages.xray.reverse.edit")
						: t("pages.xray.reverse.add")}
				</XrayModalHeader>
				<ModalCloseButton />
				<form onSubmit={submit}>
					<XrayModalBody>
						<VStack spacing={4} align="stretch">
							<XrayDialogSection title={t("pages.xray.reverse.roleSection")}>
								<SimpleGrid columns={{ base: 1, md: 2 }} spacing={3} mb={3}>
									{[
										{
											value: "internal",
											badge: "BRIDGE",
											title: t("pages.xray.reverse.internal"),
											desc: t(
												"pages.xray.reverse.internalDesc",
												"Connects out from a NAT / internal server to the public Portal and routes traffic to a local target outbound.",
											),
										},
										{
											value: "public",
											badge: "PORTAL",
											title: t("pages.xray.reverse.public"),
											desc: t(
												"pages.xray.reverse.publicDesc",
												"Receives the Bridge connection on a public server and forwards selected source inbounds through the tunnel.",
											),
										},
									].map((role) => {
										const active = type === role.value;
										return (
											<Box
												key={role.value}
												role="button"
												tabIndex={0}
												onClick={() =>
													form.setValue("type", role.value, {
														shouldDirty: true,
													})
												}
												onKeyDown={(e) => {
													if (e.key === "Enter" || e.key === " ") {
														e.preventDefault();
														form.setValue("type", role.value, {
															shouldDirty: true,
														});
													}
												}}
												p={3}
												borderRadius="md"
												borderWidth="1.5px"
												borderColor={active ? cardActiveBorder : cardBorder}
												bg={active ? cardActiveBg : cardBg}
												cursor="pointer"
												transition="all 0.15s ease"
												_hover={{
													borderColor: active ? cardActiveBorder : "gray.400",
												}}
											>
												<HStack justify="space-between" mb={1}>
													<Text fontSize="sm" fontWeight="semibold">
														{role.title}
													</Text>
													<Badge
														colorScheme={active ? "primary" : "gray"}
														variant={active ? "solid" : "subtle"}
														fontSize="10px"
													>
														{role.badge}
													</Badge>
												</HStack>
												<Text fontSize="xs" color={mutedText} lineHeight={1.4}>
													{role.desc}
												</Text>
											</Box>
										);
									})}
								</SimpleGrid>

								<FormControl mb={3}>
									<FormLabel>{t("pages.xray.reverse.mode", "Protocol mode")}</FormLabel>
									<HStack spacing={2}>
										{[
											{
												value: "vless",
												label: t("pages.xray.reverse.modeVless", "VLESS Native"),
											},
											{
												value: "domain",
												label: t(
													"pages.xray.reverse.modeDomain",
													"Domain (x-ui / 3x-ui)",
												),
											},
										].map((opt) => {
											const active = protocolMode === opt.value;
											return (
												<Button
													key={opt.value}
													size="xs"
													variant={active ? "solid" : "outline"}
													colorScheme={active ? "primary" : "gray"}
													onClick={() =>
														form.setValue("protocolMode", opt.value, {
															shouldDirty: true,
														})
													}
												>
													{opt.label}
												</Button>
											);
										})}
									</HStack>
								</FormControl>

								<XrayFieldGrid>
									<FormControl isInvalid={tagInvalid}>
										<FormLabel>{t("pages.xray.reverse.tag")}</FormLabel>
										<Input
											{...form.register("tag")}
											size="sm"
											fontFamily="mono"
											placeholder="reverse-1"
										/>
										{tagInvalid ? (
											<FormErrorMessage>
												{duplicateTag
													? t("pages.xray.reverse.tagDuplicate")
													: t("pages.xray.reverse.tagError")}
											</FormErrorMessage>
										) : (
											<FormHelperText>
												{type === "public"
													? t("pages.xray.reverse.tagPendingHint")
													: t("pages.xray.reverse.tagHint")}
											</FormHelperText>
										)}
									</FormControl>
									{isDomainMode && (
										<FormControl isInvalid={domainInvalid}>
											<FormLabel>{t("pages.xray.reverse.domain", "Domain")}</FormLabel>
											<Input
												{...form.register("domain")}
												size="sm"
												fontFamily="mono"
												placeholder="reverse.xui"
											/>
											{domainInvalid ? (
												<FormErrorMessage>
													{t(
														"pages.xray.reverse.domainRequired",
														"Enter the shared reverse domain.",
													)}
												</FormErrorMessage>
											) : (
												<FormHelperText>
													{t(
														"pages.xray.reverse.domainHelp",
														"Shared reverse domain (must match the Domain on x-ui / 3x-ui, e.g. reverse.xui).",
													)}
												</FormHelperText>
											)}
										</FormControl>
									)}
								</XrayFieldGrid>
							</XrayDialogSection>

							{type === "internal" ? (
								<XrayDialogSection
									title={t(
										"pages.xray.reverse.internalSection",
										"Bridge configuration (Internal device)",
									)}
								>
									<XrayFieldGrid>
										<FormControl isInvalid={!connectionOutbound}>
											<FormLabel>
												{isDomainMode
													? t(
															"pages.xray.reverse.interconnectionOutbound",
															"Interconnection outbound",
														)
													: t("pages.xray.reverse.vlessOutbound")}
											</FormLabel>
											<SearchableTagSelect
												mode="single"
												options={
													isDomainMode
														? (outboundOptions ?? outboundTags)
														: (vlessOutboundOptions ?? vlessOutboundTags)
												}
												value={connectionOutbound}
												onChange={(value) =>
													form.setValue("interconnectionOutboundTag", value, {
														shouldDirty: true,
													})
												}
												placeholder={t("pages.xray.reverse.selectVlessOutbound")}
												searchPlaceholder={t("search")}
												emptyText={t("pages.xray.reverse.noVlessOutbound")}
												rightElement={
													<OutboundTestButton
														label={t("pages.xray.routeTester.test")}
														tag={connectionOutbound}
														isTesting={outboundTestingByTag[connectionOutbound]}
														onTest={onTestOutbound}
													/>
												}
											/>
											<FormHelperText>
												{isDomainMode
													? t(
															"pages.xray.reverse.interconnectionOutboundHelp",
															"Outbound pointing to the x-ui / 3x-ui Portal server.",
														)
													: t(
															"pages.xray.reverse.vlessOutboundHelp",
															"VLESS outbound pointing to your public Portal server.",
														)}
											</FormHelperText>
											<FormErrorMessage>
												{t("pages.xray.reverse.vlessOutboundRequired")}
											</FormErrorMessage>
										</FormControl>
										<FormControl isInvalid={!targetOutbound}>
											<FormLabel>{t("pages.xray.reverse.target")}</FormLabel>
											<SearchableTagSelect
												mode="single"
												options={(outboundOptions ?? outboundTags).filter(
													(option) =>
														(typeof option === "string"
															? option
															: option.value) !== connectionOutbound,
												)}
												value={targetOutbound}
												onChange={(value) =>
													form.setValue("outboundTag", value, {
														shouldDirty: true,
													})
												}
												placeholder={t("pages.xray.reverse.selectTargetOutbound")}
												searchPlaceholder={t("search")}
												emptyText={t("pages.xray.reverse.noTargetOutbound")}
												rightElement={
													<OutboundTestButton
														label={t("pages.xray.routeTester.test")}
														tag={targetOutbound}
														isTesting={outboundTestingByTag[targetOutbound]}
														onTest={onTestOutbound}
													/>
												}
											/>
											<FormHelperText>
												{t(
													"pages.xray.reverse.targetHelp",
													"Where tunneled requests exit on this device (for example, direct).",
												)}
											</FormHelperText>
											<FormErrorMessage>
												{t("pages.xray.reverse.targetRequired")}
											</FormErrorMessage>
										</FormControl>
										{!isDomainMode && connectionDetails && (
											<>
												<FormControl>
													<FormLabel>
														{t("pages.xray.reverse.credentialId")}
													</FormLabel>
													<InputGroup size="sm">
														<Input
															value={connectionDetails.credentialId}
															isReadOnly
															fontFamily="mono"
															pr="2.5rem"
														/>
														<InputRightElement>
															<Tooltip
																label={t(
																	copiedUuid
																		? "pages.xray.reverse.copied"
																		: "pages.xray.reverse.copyUuid",
																	copiedUuid ? "Copied" : "Copy UUID",
																)}
															>
																<IconButton
																	aria-label="Copy UUID"
																	size="xs"
																	variant="ghost"
																	icon={
																		copiedUuid ? (
																			<CheckIcon width={14} height={14} />
																		) : (
																			<ClipboardDocumentIcon
																				width={14}
																				height={14}
																			/>
																		)
																	}
																	onClick={() => handleCopyUuid(activeUuid)}
																/>
															</Tooltip>
														</InputRightElement>
													</InputGroup>
													<FormHelperText>
														{t("pages.xray.reverse.pairingHint")}
													</FormHelperText>
												</FormControl>
												<FormControl>
													<FormLabel>{t("userDialog.flow.label")}</FormLabel>
													<Input
														value={
															connectionDetails.flow ||
															t("userDialog.flow.none")
														}
														isReadOnly
														size="sm"
													/>
												</FormControl>
											</>
										)}
									</XrayFieldGrid>
								</XrayDialogSection>
							) : (
								<XrayDialogSection
									title={t(
										"pages.xray.reverse.publicSection",
										"Portal configuration (Public server)",
									)}
								>
									<XrayFieldGrid>
										<FormControl isInvalid={!connectionInbound}>
											<FormLabel>
												{isDomainMode
													? t(
															"pages.xray.reverse.interconnectionInbound",
															"Interconnection inbound",
														)
													: t("pages.xray.reverse.vlessInbound")}
											</FormLabel>
											<SearchableTagSelect
												mode="single"
												options={isDomainMode ? inboundTags : vlessInboundTags}
												value={connectionInbound}
												onChange={(value) =>
													form.setValue("interconnectionInboundTag", value, {
														shouldDirty: true,
													})
												}
												placeholder={t("pages.xray.reverse.selectVlessInbound")}
												searchPlaceholder={t("search")}
											/>
											<FormHelperText>
												{isDomainMode
													? t(
															"pages.xray.reverse.interconnectionInboundHelp",
															"Inbound that receives the Bridge tunnel connection (for example, inbound-443).",
														)
													: t(
															"pages.xray.reverse.vlessInboundHelp",
															"VLESS inbound that accepts the incoming Bridge connection.",
														)}
											</FormHelperText>
											<FormErrorMessage>
												{t("pages.xray.reverse.vlessInboundRequired")}
											</FormErrorMessage>
										</FormControl>
										{!isDomainMode && (
											<>
										<FormControl isInvalid={credentialInvalid}>
											<FormLabel>
												{t("pages.xray.reverse.credentialId")}
											</FormLabel>
											<InputGroup size="sm">
												<Input
													{...form.register("credentialId")}
													fontFamily="mono"
													pr="4.5rem"
												/>
												<InputRightElement width="4.25rem">
													<HStack spacing={0.5}>
														<Tooltip
															label={t(
																"pages.xray.reverse.regenerateUuid",
																"Generate UUID",
															)}
														>
															<IconButton
																aria-label="Generate UUID"
																size="xs"
																variant="ghost"
																icon={<ArrowPathIcon width={14} height={14} />}
																onClick={handleRegenerateUuid}
															/>
														</Tooltip>
														<Tooltip
															label={t(
																copiedUuid
																	? "pages.xray.reverse.copied"
																	: "pages.xray.reverse.copyUuid",
																copiedUuid ? "Copied" : "Copy UUID",
															)}
														>
															<IconButton
																aria-label="Copy UUID"
																size="xs"
																variant="ghost"
																icon={
																	copiedUuid ? (
																		<CheckIcon width={14} height={14} />
																	) : (
																		<ClipboardDocumentIcon
																			width={14}
																			height={14}
																		/>
																	)
																}
																onClick={() => handleCopyUuid(credentialId)}
															/>
														</Tooltip>
													</HStack>
												</InputRightElement>
											</InputGroup>
											{credentialInvalid ? (
												<FormErrorMessage>
													{t("pages.xray.reverse.credentialIdError")}
												</FormErrorMessage>
											) : (
												<FormHelperText>
													{t("pages.xray.reverse.pairingHint")}
												</FormHelperText>
											)}
										</FormControl>
										<FormControl>
											<FormLabel>{t("userDialog.flow.label")}</FormLabel>
											<SearchableTagSelect
												mode="single"
												options={[
													{ value: "", label: t("userDialog.flow.none") },
													"xtls-rprx-vision",
												]}
												value={flowValue}
												onChange={(value) =>
													form.setValue("flow", value, { shouldDirty: true })
												}
												placeholder={t("userDialog.flow.none")}
												searchPlaceholder={t("search")}
											/>
										</FormControl>
											</>
										)}
										<FormControl isInvalid={!sourceInbounds.length}>
											<FormLabel>
												{t("pages.xray.reverse.sourceInbounds")}
											</FormLabel>
											<SearchableTagSelect
												mode="multiple"
												options={inboundTags.filter(
													(item) => item !== connectionInbound,
												)}
												value={sourceInbounds}
												onChange={(value) =>
													form.setValue("inboundTags", value, {
														shouldDirty: true,
													})
												}
												placeholder={t(
													"pages.xray.reverse.selectSourceInbounds",
												)}
												searchPlaceholder={t("search")}
											/>
											<FormHelperText>
												{t(
													"pages.xray.reverse.sourceInboundsHelp",
													"Traffic from these inbounds will be routed into the reverse tunnel.",
												)}
											</FormHelperText>
											<FormErrorMessage>
												{t("pages.xray.reverse.inboundRequired")}
											</FormErrorMessage>
										</FormControl>
									</XrayFieldGrid>
								</XrayDialogSection>
							)}

							<Box
								p={3}
								borderRadius="md"
								borderWidth="1px"
								borderColor={cardBorder}
								bg={flowBg}
							>
								<Text
									fontSize="11px"
									fontWeight="semibold"
									color={mutedText}
									mb={2}
								>
									{t("pages.xray.reverse.flowPreview", "Traffic flow preview")}
								</Text>
								<Flex align="center" gap={2} wrap="wrap">
									{type === "internal" ? (
										<>
											<FlowNode
												label={
													connectionOutbound ||
													t("pages.xray.reverse.selectVlessOutbound")
												}
												muted={!connectionOutbound}
											/>
											<Box color={arrowColor}>
												<ArrowRightIcon width={14} height={14} />
											</Box>
											<FlowNode label={safeTag} highlight />
											<Box color={arrowColor}>
												<ArrowRightIcon width={14} height={14} />
											</Box>
											<FlowNode
												label={
													targetOutbound ||
													t("pages.xray.reverse.selectTargetOutbound")
												}
												muted={!targetOutbound}
											/>
										</>
									) : (
										<>
											<FlowNode
												label={sourceSummary}
												muted={!sourceInbounds.length}
											/>
											<Box color={arrowColor}>
												<ArrowRightIcon width={14} height={14} />
											</Box>
											<FlowNode label={safeTag} highlight />
											<Box color={arrowColor}>
												<ArrowRightIcon width={14} height={14} />
											</Box>
											<FlowNode
												label={
													connectionInbound ||
													t("pages.xray.reverse.selectVlessInbound")
												}
												muted={!connectionInbound}
											/>
										</>
									)}
								</Flex>
								<Text fontSize="11px" color={mutedText} mt={2}>
									{isDomainMode
										? type === "internal"
											? `Rules: [${safeTag}] + domain [full:${domain.trim() || "?"}] → [${connectionOutbound || "?"}] | [${safeTag}] → [${targetOutbound || "?"}]`
											: `Rules: [${connectionInbound || "?"}] + domain [full:${domain.trim() || "?"}] → [${safeTag}] | [${sourceInbounds.join(", ") || "?"}] → [${safeTag}]`
										: type === "internal"
											? t(
													"pages.xray.reverse.rulePreviewInternal",
													"Auto rule: inboundTag [{{tag}}] → outboundTag [{{target}}]",
													{
														tag: safeTag,
														target: targetOutbound || "?",
													},
												)
											: t(
													"pages.xray.reverse.rulePreviewPublic",
													"Auto rule: inboundTag [{{sources}}] → outboundTag [{{tag}}]",
													{
														sources: sourceInbounds.join(", ") || "?",
														tag: safeTag,
													},
												)}
								</Text>
							</Box>
						</VStack>
					</XrayModalBody>
					<XrayModalFooter justifyContent="flex-end">
						<Button variant="outline" onClick={onClose}>
							{t("cancel")}
						</Button>
						<Button
							type="submit"
							colorScheme="primary"
							size="sm"
							isDisabled={!isValid}
						>
							{mode === "edit" ? t("save") : t("add")}
						</Button>
					</XrayModalFooter>
				</form>
			</XrayModalContent>
		</Modal>
	);
};
